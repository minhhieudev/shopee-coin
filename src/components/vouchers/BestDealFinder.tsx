import { useMemo, useState } from 'react'
import {
  ArrowRight,
  Award,
  Check,
  Clock,
  Coins,
  Sparkles,
  Ticket,
  X,
} from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'
import {
  findBestDeals,
  formatCompactK,
  formatNumber,
  formatVnd,
  getAccountMonogram,
  maskAccountName,
  maskPhone,
} from '../../lib/calculator'
import { formatTimeRemaining, isVoucherExpiringSoon } from '../../lib/date'
import type { BestDealResult } from '../../types'
import { ToggleSwitch } from '../common/ToggleSwitch'

interface BestDealFinderProps {
  maxResults?: number
  fullPage?: boolean
  compact?: boolean
}

const ORDER_PRESETS = [50000, 100000, 150000, 300000, 500000]

export function BestDealFinder({
  maxResults = 3,
  fullPage = false,
  compact = false,
}: BestDealFinderProps) {
  const accounts = useAppStore((s) => s.accounts)
  const vouchers = useAppStore((s) => s.vouchers)
  const privacyMode = useAppStore((s) => s.privacyMode)
  const setActiveTab = useAppStore((s) => s.setActiveTab)
  const markVoucherUsed = useAppStore((s) => s.markVoucherUsed)
  const setAccountBalance = useAppStore((s) => s.setAccountBalance)
  const pushToast = useAppStore((s) => s.pushToast)

  const [orderValueRaw, setOrderValueRaw] = useState('150000')
  const [prioritizeExpiring, setPrioritizeExpiring] = useState(true)
  const [confirmDeal, setConfirmDeal] = useState<BestDealResult | null>(null)
  const [coinsToApply, setCoinsToApply] = useState('0')
  const [applying, setApplying] = useState(false)

  const orderValue = Math.max(0, Number.parseInt(orderValueRaw.replace(/[^\d]/g, ''), 10) || 0)

  const deals = useMemo(
    () =>
      findBestDeals(accounts, vouchers, orderValue, new Date(), {
        prioritizeExpiring,
      }).slice(0, maxResults),
    [accounts, vouchers, orderValue, prioritizeExpiring, maxResults],
  )

  const openConfirmDeal = (deal: BestDealResult) => {
    setConfirmDeal(deal)
    setCoinsToApply(String(deal.usableCoins))
  }

  const handleConfirmApply = async () => {
    if (!confirmDeal) return
    setApplying(true)
    const spend = Math.max(0, Number.parseInt(coinsToApply.replace(/[^\d]/g, ''), 10) || 0)
    const clampedSpend = Math.min(confirmDeal.account.coinBalance, spend)

    if (confirmDeal.bestVoucher) {
      await markVoucherUsed(confirmDeal.bestVoucher.id, clampedSpend)
    } else if (clampedSpend > 0) {
      await setAccountBalance(
        confirmDeal.account.id,
        confirmDeal.account.coinBalance - clampedSpend,
        `Applied ${formatNumber(clampedSpend)} coins to ${formatVnd(orderValue)} order`,
      )
      pushToast('success', `Deducted ${formatNumber(clampedSpend)} coins from ${confirmDeal.account.name}.`)
    }

    setApplying(false)
    setConfirmDeal(null)
  }

  const topDeal = deals[0] ?? null

  return (
    <>
      <div className={fullPage && !compact ? 'flex flex-col gap-3 lg:h-full lg:min-h-0' : ''}>
      {compact ? (
        <section className="kpi-card-gradient rounded-xl px-3.5 py-2.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Left: Order input + presets + switch */}
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FFF1EE] text-[#EE4D2D] dark:bg-[#EE4D2D]/20 dark:text-[#FF7A52] text-[10px] font-bold uppercase tracking-wider shrink-0">
                <Sparkles className="w-3 h-3" />
                Optimizer
              </span>

              <div className="relative w-32 sm:w-36">
                <input
                  type="text"
                  inputMode="numeric"
                  aria-label="Estimated order value"
                  value={orderValue > 0 ? formatNumber(orderValue) : ''}
                  onChange={(e) => setOrderValueRaw(e.target.value.replace(/[^\d]/g, ''))}
                  placeholder="150,000"
                  className="w-full h-8 pl-2.5 pr-6 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-bold text-slate-900 dark:text-white tabular-nums-inter focus:outline-none focus:border-[#EE4D2D]"
                />
                <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                  ₫
                </span>
              </div>

              <div className="hidden xl:flex items-center gap-1">
                {[100000, 150000, 300000].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setOrderValueRaw(String(val))}
                    className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer tabular-nums-inter ${
                      orderValue === val
                        ? 'bg-[#EE4D2D] text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70'
                    }`}
                  >
                    {formatCompactK(val)}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5 pl-1 border-l border-slate-200 dark:border-slate-700">
                <ToggleSwitch
                  id="prioritize-expiring-switch"
                  checked={prioritizeExpiring}
                  onChange={setPrioritizeExpiring}
                  label="Prioritize expiring vouchers under 48 hours"
                />
                <label
                  htmlFor="prioritize-expiring-switch"
                  className="text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer select-none whitespace-nowrap"
                >
                  Prioritize &lt;48h
                </label>
              </div>
            </div>

            {/* Right: Live #1 Match Summary */}
            <div className="flex items-center gap-2.5 flex-wrap ml-auto">
              {topDeal ? (
                <>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-[11px] font-semibold text-slate-400">Best:</span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {maskAccountName(topDeal.account.name, privacyMode)}
                    </span>
                    <span className="font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums-inter">
                      -{formatVnd(topDeal.totalSavings)}
                    </span>
                    <span className="hidden sm:inline text-slate-500 dark:text-slate-400 tabular-nums-inter">
                      (Pay {formatVnd(topDeal.finalPayable)})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => openConfirmDeal(topDeal)}
                    className="btn-primary-coral px-3 h-8 rounded-lg text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    Use
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </>
              ) : (
                <span className="text-xs text-slate-400">No eligible account for this order</span>
              )}
              <button
                type="button"
                onClick={() => setActiveTab('best-deal')}
                className="px-2.5 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:border-[#EE4D2D] hover:text-[#EE4D2D] cursor-pointer whitespace-nowrap"
              >
                All deals →
              </button>
            </div>
          </div>
        </section>
      ) : (
      <section className="shrink-0 kpi-card-gradient rounded-2xl p-3.5 sm:p-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left: Order Value Input & Priority Option */}
          <div className="lg:col-span-5 space-y-3">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FFF1EE] text-[#EE4D2D] dark:bg-[#EE4D2D]/20 dark:text-[#FF7A52] text-[10px] font-bold uppercase tracking-wider">
                <Sparkles className="w-3 h-3" />
                Order Optimizer
              </div>
              <h2 className="mt-1.5 text-lg font-extrabold text-slate-900 dark:text-white tracking-tight">
                Find Best Account for Your Order
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Matches top eligible voucher + up to 50% coin redemption per account.
              </p>
            </div>

            {/* Recessed Currency Input Card */}
            <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 p-3 space-y-2 shadow-2xs">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold uppercase tracking-wider text-slate-400">
                  Estimated Order Value
                </span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                  ● Up to 50% coins
                </span>
              </div>

              <div className="relative">
                <input
                  type="text"
                  inputMode="numeric"
                  aria-label="Estimated order value"
                  value={orderValue > 0 ? formatNumber(orderValue) : ''}
                  onChange={(e) => setOrderValueRaw(e.target.value.replace(/[^\d]/g, ''))}
                  placeholder="150,000"
                  className="w-full h-10 pl-3 pr-9 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-lg font-extrabold text-slate-900 dark:text-white tabular-nums-inter focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:border-[#EE4D2D]"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">
                  ₫
                </span>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                <span className="text-[11px] text-slate-400 mr-0.5">Quick:</span>
                {ORDER_PRESETS.map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setOrderValueRaw(String(val))}
                    className={`px-2 py-0.5 rounded-md text-xs font-semibold transition-colors cursor-pointer tabular-nums-inter ${
                      orderValue === val
                        ? 'bg-[#EE4D2D] text-white shadow-2xs'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70'
                    }`}
                  >
                    {formatCompactK(val)}
                  </button>
                ))}
              </div>
            </div>

            {/* Prioritize <48h Switch Card */}
            <div className="rounded-xl bg-amber-50/75 dark:bg-amber-950/25 border border-amber-200/70 dark:border-amber-800/40 px-3 py-2 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <Clock className="w-4 h-4 text-orange-500 shrink-0" />
                <label
                  htmlFor="prioritize-expiring-switch"
                  className="text-xs font-bold text-slate-900 dark:text-white cursor-pointer truncate"
                >
                  Prioritize expiring vouchers (&lt;48h)
                </label>
              </div>
              <ToggleSwitch
                id="prioritize-expiring-switch"
                checked={prioritizeExpiring}
                onChange={setPrioritizeExpiring}
                label="Prioritize expiring vouchers under 48 hours"
              />
            </div>
          </div>

          {/* Right: Live Ranked Deals (when fullPage, highlight #1 hero next to controls to avoid empty void) */}
          <div className="lg:col-span-7 space-y-2.5">
            <div className="flex items-center justify-between text-xs px-0.5">
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-800 dark:text-slate-200">
                  {fullPage ? 'Top Recommendation' : `Top ${Math.min(maxResults, deals.length)} Recommendations`}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-300 tabular-nums-inter">
                  Order {formatVnd(orderValue)}
                </span>
              </div>
              <span className="text-[11px] text-slate-400 hidden sm:inline">
                Ranked by max savings &amp; expiry
              </span>
            </div>

            {deals.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 bg-white/70 dark:bg-slate-900/50 p-8 text-center text-xs text-slate-500">
                {orderValue <= 0
                  ? 'Enter an order amount to rank the most cost-saving accounts.'
                  : 'No active accounts have usable coins or eligible vouchers for this order amount.'}
              </div>
            ) : (
              (fullPage ? deals.slice(0, 1) : deals).map((deal, idx) => {
                const isFirst = idx === 0
                const urgentVoucher = deal.bestVoucher ? isVoucherExpiringSoon(deal.bestVoucher) : false

                return (
                  <div
                    key={deal.account.id}
                    className={`rounded-2xl bg-white dark:bg-slate-900/90 border transition-shadow hover:shadow-md ${
                      isFirst
                        ? 'p-4 border-[#EE4D2D]/35 ring-1 ring-[#EE4D2D]/10 shadow-sm'
                        : 'p-3.5 border-slate-200/80 dark:border-slate-700/80'
                    }`}
                  >
                    {isFirst && (
                      <div className="mb-2 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 text-[10px] font-extrabold uppercase tracking-wider">
                        <Award className="w-3 h-3 text-amber-600" />
                        Best Deal
                      </div>
                    )}

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          {!isFirst && (
                            <span className="w-5 h-5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] font-bold inline-flex items-center justify-center tabular-nums-inter shrink-0">
                              {idx + 1}
                            </span>
                          )}
                          <span className="font-bold text-sm sm:text-base text-slate-900 dark:text-white truncate">
                            {maskAccountName(deal.account.name, privacyMode)}
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums-inter">
                            {deal.account.deviceName || 'Unassigned Device'}
                            {deal.account.phoneLast4 ? ` · ${maskPhone(deal.account.phoneLast4, privacyMode)}` : ''}
                          </span>
                        </div>

                        {isFirst && (
                          <div className="flex items-baseline gap-2.5 flex-wrap">
                            <span className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums-inter">
                              -{formatVnd(deal.totalSavings)}
                            </span>
                            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums-inter">
                              Pay only:{' '}
                              <strong className="text-slate-900 dark:text-white">
                                {formatVnd(deal.finalPayable)}
                              </strong>
                            </span>
                          </div>
                        )}

                        <div className="flex items-center gap-1.5 flex-wrap">
                          {deal.bestVoucher && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#FFF1EE] text-[#EE4D2D] dark:bg-[#EE4D2D]/15 dark:text-[#FF7A52] text-[11px] font-semibold tabular-nums-inter">
                              <Ticket className="w-3 h-3" />
                              {deal.bestVoucher.title} (-{formatCompactK(deal.voucherDiscount)})
                            </span>
                          )}
                          {deal.usableCoins > 0 && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 text-[11px] font-semibold tabular-nums-inter">
                              <Coins className="w-3 h-3 text-amber-500" />
                              Use {formatNumber(deal.usableCoins)} coins (-{formatCompactK(deal.usableCoins)})
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                        {!isFirst && (
                          <div className="text-left sm:text-right">
                            <p className="text-base font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums-inter">
                              -{formatVnd(deal.totalSavings)}
                            </p>
                            <p className="text-[11px] text-slate-400 tabular-nums-inter">
                              Pay: {formatVnd(deal.finalPayable)}
                            </p>
                          </div>
                        )}

                        <div className="flex flex-col items-end gap-1">
                          <button
                            type="button"
                            onClick={() => openConfirmDeal(deal)}
                            className={`px-3.5 h-9 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                              isFirst
                                ? 'btn-primary-coral'
                                : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#EE4D2D] hover:text-[#EE4D2D]'
                            }`}
                          >
                            <span>{isFirst ? 'Use this account' : 'Select'}</span>
                            {isFirst && <ArrowRight className="w-3.5 h-3.5" />}
                          </button>

                          {isFirst && urgentVoucher && deal.bestVoucher && (
                            <span className="text-[10px] font-semibold text-orange-600 dark:text-orange-400 flex items-center gap-1 tabular-nums-inter">
                              <Clock className="w-3 h-3" />
                              {formatTimeRemaining(deal.bestVoucher.expiresAt)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>
      </section>
      )}

      {/* Full-Page Ranked Comparison Table */}
      {!compact && fullPage && deals.length > 0 && (
        <section className="flex-1 min-h-0 flex flex-col card-surface rounded-2xl overflow-hidden">
          <div className="shrink-0 px-4 sm:px-5 py-3 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                All Ranked Accounts ({deals.length})
              </h3>
              <p className="text-xs text-slate-400">
                Comparison for {formatVnd(orderValue)} order · {prioritizeExpiring ? 'Expiring vouchers prioritized' : 'Sorted by highest savings'}
              </p>
            </div>
          </div>

          {/* Desktop Comparison Table (only table body scrolls) */}
          <div className="hidden md:block flex-1 min-h-0 overflow-auto">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 z-10 bg-slate-50 dark:bg-slate-800 border-b border-slate-100 dark:border-slate-800 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-2.5 w-14 text-center">Rank</th>
                  <th className="px-3 py-2.5">Account &amp; Device</th>
                  <th className="px-3 py-2.5">Matched Voucher</th>
                  <th className="px-3 py-2.5 text-right">Coins Applied</th>
                  <th className="px-3 py-2.5 text-right">Total Savings</th>
                  <th className="px-3 py-2.5 text-right">Final Pay</th>
                  <th className="px-4 py-2.5 text-right w-32">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {deals.map((deal, idx) => {
                  const mono = getAccountMonogram(deal.account.name)
                  const urgentVoucher = deal.bestVoucher ? isVoucherExpiringSoon(deal.bestVoucher) : false
                  return (
                    <tr key={deal.account.id} className="hover:bg-[#FAFAF9] dark:hover:bg-slate-800/40">
                      <td className="px-4 py-2.5 text-center">
                        <span
                          className={`inline-flex w-6 h-6 rounded-full items-center justify-center text-xs font-bold tabular-nums-inter ${
                            idx === 0
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300'
                              : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                          }`}
                        >
                          {idx + 1}
                        </span>
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`w-8 h-8 rounded-lg ${mono.colorClass} text-[11px] font-extrabold flex items-center justify-center shrink-0 tabular-nums-inter`}
                          >
                            {mono.text}
                          </span>
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 dark:text-white truncate">
                              {maskAccountName(deal.account.name, privacyMode)}
                            </p>
                            <p className="text-[11px] text-slate-400 tabular-nums-inter">
                              {deal.account.deviceName || 'Unassigned Device'}
                              {deal.account.phoneLast4 ? ` · ${maskPhone(deal.account.phoneLast4, privacyMode)}` : ''}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-2.5">
                        {deal.bestVoucher ? (
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#FFF1EE] text-[#EE4D2D] dark:bg-[#EE4D2D]/15 dark:text-[#FF7A52] text-xs font-semibold tabular-nums-inter">
                              <Ticket className="w-3 h-3" />
                              {deal.bestVoucher.title} (-{formatCompactK(deal.voucherDiscount)})
                            </span>
                            {urgentVoucher && (
                              <span className="text-[10px] font-semibold text-orange-600 dark:text-orange-400 tabular-nums-inter">
                                · {formatTimeRemaining(deal.bestVoucher.expiresAt)}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums-inter">
                        {deal.usableCoins > 0 ? (
                          <span className="inline-flex items-center justify-end gap-1 font-semibold text-amber-600 dark:text-amber-400 text-xs">
                            <Coins className="w-3.5 h-3.5" />
                            {formatNumber(deal.usableCoins)}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-right font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums-inter">
                        -{formatVnd(deal.totalSavings)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-bold text-slate-900 dark:text-white tabular-nums-inter">
                        {formatVnd(deal.finalPayable)}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => openConfirmDeal(deal)}
                          className={`px-3 h-8 rounded-lg text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ${
                            idx === 0
                              ? 'btn-primary-coral'
                              : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#EE4D2D] hover:text-[#EE4D2D]'
                          }`}
                        >
                          {idx === 0 ? 'Use' : 'Select'}
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className="shrink-0 hidden md:flex px-4 py-2 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-[#131A2A] items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums-inter">
            <span>Showing <strong className="text-slate-800 dark:text-white">{deals.length}</strong> ranked accounts</span>
            <span>Up to 50% coin redemption per order</span>
          </div>

          {/* Mobile Stacked Comparison List */}
          <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
            {deals.map((deal, idx) => (
              <div key={deal.account.id} className="p-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-bold text-sm text-slate-900 dark:text-white truncate">
                    #{idx + 1} · {maskAccountName(deal.account.name, privacyMode)}
                  </p>
                  <p className="text-xs text-emerald-600 dark:text-emerald-400 font-bold tabular-nums-inter mt-0.5">
                    -{formatVnd(deal.totalSavings)} · Pay {formatVnd(deal.finalPayable)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openConfirmDeal(deal)}
                  className="px-3 h-8 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 shrink-0 cursor-pointer"
                >
                  Select
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
      </div>

      {/* Confirm Deal Modal */}
      {confirmDeal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="w-full max-w-md card-surface rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Confirm Order Redemption
              </h3>
              <button
                type="button"
                onClick={() => setConfirmDeal(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3.5 space-y-1.5 text-xs">
              <p className="font-bold text-slate-900 dark:text-white text-sm">
                {maskAccountName(confirmDeal.account.name, privacyMode)}
              </p>
              {confirmDeal.bestVoucher && (
                <p className="text-[#EE4D2D] font-semibold">
                  Mark voucher as used: {confirmDeal.bestVoucher.title}
                </p>
              )}
              <p className="text-slate-500 dark:text-slate-400 tabular-nums-inter">
                Available coins: {formatNumber(confirmDeal.account.coinBalance)} coins
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Coins spent on this order (0 if none)
              </label>
              <input
                type="number"
                min={0}
                max={confirmDeal.account.coinBalance}
                value={coinsToApply}
                onChange={(e) => setCoinsToApply(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-bold tabular-nums-inter focus:outline-none focus:border-[#EE4D2D]"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setConfirmDeal(null)}
                className="px-4 h-9 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={applying}
                onClick={() => void handleConfirmApply()}
                className="btn-primary-coral px-4 h-9 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                Confirm Order
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
