import { useEffect, useState } from 'react'
import {
  Check,
  Coins,
  Copy,
  Edit3,
  Gauge,
  Mail,
  RotateCcw,
  Smartphone,
  Ticket,
  Wallet,
  X,
} from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'
import {
  formatNumber,
  formatVnd,
  maskAccountName,
  maskEmail,
} from '../../lib/calculator'
import {
  formatTimeSince,
  getVietnamMonthKey,
  isMonthlyCoinLimitReached,
} from '../../lib/date'
import type { ShopeeAccount } from '../../types'

interface AccountDetailDrawerProps {
  onEditAccount: (acc: ShopeeAccount) => void
}

export function AccountDetailDrawer({ onEditAccount }: AccountDetailDrawerProps) {
  const selectedId = useAppStore((s) => s.selectedDrawerAccountId)
  const setSelectedId = useAppStore((s) => s.setSelectedDrawerAccountId)
  const accounts = useAppStore((s) => s.accounts)
  const privacyMode = useAppStore((s) => s.privacyMode)
  const setAccountBalance = useAppStore((s) => s.setAccountBalance)
  const setAccountWithdrawnCoins = useAppStore((s) => s.setAccountWithdrawnCoins)
  const setAccountWithdrawnExpiry = useAppStore((s) => s.setAccountWithdrawnExpiry)
  const updateAccount = useAppStore((s) => s.updateAccount)
  const markAccountVoucherUsed = useAppStore((s) => s.markAccountVoucherUsed)
  const resetAccountVoucherUsed = useAppStore((s) => s.resetAccountVoucherUsed)
  const setAccountMonthlyLimitReached = useAppStore((s) => s.setAccountMonthlyLimitReached)
  const pushToast = useAppStore((s) => s.pushToast)

  const account = accounts.find((a) => a.id === selectedId) ?? null

  const [balanceInput, setBalanceInput] = useState('')
  const [withdrawnInput, setWithdrawnInput] = useState('')
  const [withdrawnExpiryInput, setWithdrawnExpiryInput] = useState('')
  const [notesInput, setNotesInput] = useState('')
  const [savingNotes, setSavingNotes] = useState(false)

  useEffect(() => {
    if (!account) return
    setBalanceInput(String(account.coinBalance))
    setWithdrawnInput(String(account.withdrawnCoins ?? 0))
    setWithdrawnExpiryInput(account.withdrawnExpiringDate?.slice(0, 10) ?? '')
    setNotesInput(account.notes ?? '')
  }, [
    account?.id,
    account?.coinBalance,
    account?.withdrawnCoins,
    account?.withdrawnExpiringDate,
    account?.notes,
  ])

  if (!account) return null

  const handleSaveBalance = async () => {
    const val = Number.parseInt(balanceInput.replace(/[^\d]/g, ''), 10)
    if (Number.isNaN(val)) return
    await setAccountBalance(account.id, val)
  }

  const handleSaveWithdrawn = async () => {
    const val = Number.parseInt(withdrawnInput.replace(/[^\d]/g, ''), 10)
    if (Number.isNaN(val)) return
    await setAccountWithdrawnCoins(account.id, val)
  }

  const handleSaveNotes = async () => {
    setSavingNotes(true)
    await updateAccount(account.id, { notes: notesInput })
    setSavingNotes(false)
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/45 backdrop-blur-xs">
      <div className="fixed inset-0" onClick={() => setSelectedId(null)} />
      <aside className="relative z-10 w-full max-w-lg bg-white dark:bg-[#131A2A] h-full shadow-2xl border-l border-slate-200 dark:border-slate-800 flex flex-col">
        {/* Header */}
        <div className="shrink-0 px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-slate-900 dark:text-white truncate">
              {maskAccountName(account.name, privacyMode)}
            </h2>
            {(account.deviceName || account.gmail) && (
              <div className="mt-1 flex items-center gap-1.5 flex-wrap text-xs text-slate-500 dark:text-slate-400">
                {account.deviceName && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800">
                    <Smartphone className="w-3 h-3 text-[#EE4D2D]" />
                    {account.deviceName}
                  </span>
                )}
                {account.gmail && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800">
                    <Mail className="w-3 h-3 text-indigo-500" />
                    <span>{maskEmail(account.gmail, privacyMode)}</span>
                    {!privacyMode && (
                      <button
                        type="button"
                        onClick={() => {
                          void navigator.clipboard.writeText(account.gmail!)
                          pushToast('info', `Copied ${account.gmail}`)
                        }}
                        title="Copy Gmail"
                        className="hover:text-[#EE4D2D] cursor-pointer"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                    )}
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onEditAccount(account)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1 cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              Edit
            </button>
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body (pinned controls + internal scroll ledger) */}
        <div className="flex-1 min-h-0 flex flex-col gap-3 p-4 overflow-hidden">
          <div className="shrink-0 space-y-2.5">
            {/* Compact Coin Balances Card */}
            <div className="rounded-2xl bg-gradient-to-br from-amber-50/90 to-orange-50/40 dark:from-amber-950/30 dark:to-slate-900 border border-amber-200/70 dark:border-amber-800/40 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Coins className="w-4 h-4 text-amber-500" />
                  Coin Balances
                </span>
                <span className="inline-flex items-baseline gap-1 px-2.5 py-0.5 rounded-lg border border-amber-400/80 bg-amber-100/70 text-amber-700 dark:border-amber-500/60 dark:bg-amber-950/40 dark:text-amber-300 tabular-nums-inter">
                  <span className="text-[11px] font-semibold opacity-80">Total:</span>
                  <span className="text-xs font-extrabold">
                    {formatNumber((account.coinBalance || 0) + (account.withdrawnCoins ?? 0))}
                  </span>
                  <span className="text-[10px] font-bold uppercase opacity-75">coins</span>
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-amber-800 dark:text-amber-300">
                      Unwithdrawn
                    </span>
                    <span className="text-slate-400 tabular-nums-inter">
                      ≈ {formatVnd(account.coinBalance)}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={0}
                      value={balanceInput}
                      onChange={(e) => setBalanceInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') void handleSaveBalance()
                      }}
                      className="w-full min-w-0 h-8.5 px-2.5 rounded-xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-slate-700 text-sm font-bold text-amber-700 dark:text-amber-300 tabular-nums-inter focus:outline-none focus:border-[#EE4D2D]"
                    />
                    <button
                      type="button"
                      onClick={() => void handleSaveBalance()}
                      className="px-2.5 h-8.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold shrink-0 cursor-pointer"
                    >
                      Save
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
                      <Wallet className="w-3 h-3 text-emerald-600" />
                      Withdrawn
                    </span>
                    <span className="text-slate-400 tabular-nums-inter">
                      ≈ {formatVnd(account.withdrawnCoins ?? 0)}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={0}
                      value={withdrawnInput}
                      onChange={(e) => setWithdrawnInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') void handleSaveWithdrawn()
                      }}
                      className="w-full min-w-0 h-8.5 px-2.5 rounded-xl bg-white dark:bg-slate-900 border border-emerald-200 dark:border-slate-700 text-sm font-bold text-emerald-700 dark:text-emerald-300 tabular-nums-inter focus:outline-none focus:border-emerald-500"
                    />
                    <button
                      type="button"
                      onClick={() => void handleSaveWithdrawn()}
                      className="px-2.5 h-8.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shrink-0 cursor-pointer"
                    >
                      Save
                    </button>
                  </div>
                </div>
              </div>

              {(account.withdrawnCoins ?? 0) > 0 && (
                <div className="flex items-center gap-2 pt-1.5 border-t border-amber-200/60 dark:border-amber-800/40">
                  <label className="text-[11px] font-medium text-slate-600 dark:text-slate-300 shrink-0">
                    Withdrawn Expiry:
                  </label>
                  <input
                    type="date"
                    value={withdrawnExpiryInput}
                    onChange={(e) => setWithdrawnExpiryInput(e.target.value)}
                    className="flex-1 h-8 px-2 rounded-lg bg-white dark:bg-slate-900 border border-emerald-200 dark:border-slate-700 text-xs tabular-nums-inter focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      void setAccountWithdrawnExpiry(account.id, withdrawnExpiryInput || null)
                    }
                    className="px-2.5 h-8 rounded-lg border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 text-xs font-semibold cursor-pointer shrink-0"
                  >
                    Save Date
                  </button>
                </div>
              )}
            </div>

            {/* 2-Column Status Row: Voucher Status & Monthly Coin Limit */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {/* Voucher Status Card */}
              <div className="rounded-2xl border border-slate-200/80 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/40 p-3 space-y-2">
                <div className="flex items-center justify-between gap-1.5">
                  <h3 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Ticket className="w-3.5 h-3.5 text-[#EE4D2D]" />
                    Voucher Status
                  </h3>
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                      account.voucherUsed
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : 'bg-slate-200/70 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {account.voucherUsed ? 'Used' : 'Not Used'}
                  </span>
                </div>

                <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums-inter truncate">
                  Last: {formatTimeSince(account.lastVoucherUsedAt)}
                </p>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void markAccountVoucherUsed(account.id)}
                    className="flex-1 px-2.5 h-7.5 rounded-lg btn-primary-coral text-[11px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Check className="w-3 h-3" />
                    {account.voucherUsed ? 'Mark Again' : 'Mark Used'}
                  </button>
                  {account.voucherUsed && (
                    <button
                      type="button"
                      onClick={() => void resetAccountVoucherUsed(account.id)}
                      className="px-2 h-7.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 inline-flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Unmark
                    </button>
                  )}
                </div>
              </div>

              {/* Monthly Coin Limit Card */}
              {(() => {
                const currentMonthKey = getVietnamMonthKey()
                const limitReached = isMonthlyCoinLimitReached(account)
                return (
                  <div className="rounded-2xl border border-slate-200/80 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/40 p-3 space-y-2">
                    <div className="flex items-center justify-between gap-1.5">
                      <h3 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5 truncate">
                        <Gauge className="w-3.5 h-3.5 text-[#EE4D2D] shrink-0" />
                        <span className="truncate">Limit ({currentMonthKey})</span>
                      </h3>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full border bg-transparent text-[10px] font-semibold shrink-0 ${
                          limitReached
                            ? 'border-rose-500 text-rose-600 dark:border-rose-400 dark:text-rose-400'
                            : 'border-slate-300 text-slate-600 dark:border-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {limitReached ? 'Limit Reached' : 'Not Reached'}
                      </span>
                    </div>

                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      Auto-resets next month
                    </p>

                    <button
                      type="button"
                      onClick={() =>
                        void setAccountMonthlyLimitReached(account.id, !limitReached)
                      }
                      className={`w-full px-2.5 h-7.5 rounded-lg border bg-transparent text-[11px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                        limitReached
                          ? 'border-slate-300 text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800'
                          : 'border-rose-500 text-rose-600 hover:bg-rose-50/70 dark:border-rose-400 dark:text-rose-400 dark:hover:bg-rose-950/30'
                      }`}
                    >
                      <Gauge className="w-3 h-3" />
                      {limitReached ? 'Clear Limit' : 'Mark Limit Reached'}
                    </button>
                  </div>
                )
              })()}
            </div>

            {/* Compact Notes */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-900 dark:text-white">
                  Quick Notes
                </label>
                <button
                  type="button"
                  disabled={savingNotes}
                  onClick={() => void handleSaveNotes()}
                  className="text-xs font-semibold text-[#EE4D2D] hover:underline disabled:opacity-50 cursor-pointer"
                >
                  {savingNotes ? 'Saving...' : 'Save Notes'}
                </button>
              </div>
              <textarea
                rows={4}
                value={notesInput}
                onChange={(e) => setNotesInput(e.target.value)}
                placeholder="Notes for this account..."
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs focus:outline-none focus:border-[#EE4D2D]"
              />
            </div>
          </div>
        </div>
      </aside>
    </div>
  )
}
