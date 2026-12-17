import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowUpDown,
  Clock,
  Coins,
  FileSpreadsheet,
  Gauge,
  Layers,
  Pencil,
  Plus,
  Search,
  Wallet,
} from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'
import {
  formatNumber,
  formatVnd,
  getAccountMonogram,
  maskAccountName,
  maskEmail,
  maskPhone,
} from '../../lib/calculator'
import {
  formatShortDate,
  getVietnamMonthKey,
  isCoinsExpiringSoon,
  isMonthlyCoinLimitReached,
} from '../../lib/date'
import type { ShopeeAccount } from '../../types'
import { PhoneSelect } from '../common/PhoneSelect'

interface DailyFarmingViewProps {
  onOpenBulkImport: () => void
}

type CoinFilterMode = 'unwithdrawn' | 'all' | 'withdrawn'
type CoinSortField = 'default' | 'name' | 'unwithdrawn' | 'withdrawn' | 'total'

export function DailyFarmingView({ onOpenBulkImport }: DailyFarmingViewProps) {
  const accounts = useAppStore((s) => s.accounts)
  const privacyMode = useAppStore((s) => s.privacyMode)
  const setQuickAddAccountOpen = useAppStore((s) => s.setQuickAddAccountOpen)
  const setSelectedDrawerAccountId = useAppStore((s) => s.setSelectedDrawerAccountId)

  const setAccountBalance = useAppStore((s) => s.setAccountBalance)
  const setAccountWithdrawnCoins = useAppStore((s) => s.setAccountWithdrawnCoins)
  const setAccountWithdrawnExpiry = useAppStore((s) => s.setAccountWithdrawnExpiry)
  const setAccountMonthlyLimitReached = useAppStore((s) => s.setAccountMonthlyLimitReached)

  const [search, setSearch] = useState('')
  const [filterMode, setFilterMode] = useState<CoinFilterMode>('all')
  const [selectedDevice, setSelectedDevice] = useState<string>('all')
  const [sortBy, setSortBy] = useState<CoinSortField>('default')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')

  const [editingCell, setEditingCell] = useState<{
    id: string
    field: 'unwithdrawn' | 'withdrawn'
  } | null>(null)
  const [editingVal, setEditingVal] = useState('')
  const [editingExpiryId, setEditingExpiryId] = useState<string | null>(null)
  const [editingExpiryVal, setEditingExpiryVal] = useState('')
  const searchInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        searchInputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const kpi = useMemo(() => {
    let totalUnwithdrawn = 0
    let totalWithdrawn = 0
    let unwithdrawnCount = 0
    let withdrawnCount = 0
    let expiringCoinsTotal = 0
    let expiringAccountsCount = 0

    for (const acc of accounts) {
      const un = Math.max(0, acc.coinBalance || 0)
      const wd = Math.max(0, acc.withdrawnCoins ?? 0)
      totalUnwithdrawn += un
      totalWithdrawn += wd
      if (un > 0) unwithdrawnCount += 1
      if (wd > 0) withdrawnCount += 1
      if (isCoinsExpiringSoon(acc)) {
        expiringAccountsCount += 1
        expiringCoinsTotal += wd
      }
    }

    const totalCombined = totalUnwithdrawn + totalWithdrawn

    return {
      totalAccounts: accounts.length,
      totalUnwithdrawn,
      totalWithdrawn,
      totalCombined,
      unwithdrawnCount,
      withdrawnCount,
      expiringCoinsTotal,
      expiringAccountsCount,
    }
  }, [accounts])

  const deviceCounts = useMemo(() => {
    const counts = new Map<string, { total: number; unwithdrawn: number; withdrawn: number }>()
    for (const acc of accounts) {
      const dev = acc.deviceName?.trim() || 'Unassigned Phone'
      const cur = counts.get(dev) ?? { total: 0, unwithdrawn: 0, withdrawn: 0 }
      cur.total += 1
      cur.unwithdrawn += Math.max(0, acc.coinBalance || 0)
      cur.withdrawn += Math.max(0, acc.withdrawnCoins || 0)
      counts.set(dev, cur)
    }
    return Array.from(counts.entries()).sort((a, b) => a[0].localeCompare(b[0], 'en'))
  }, [accounts])

  const filteredAccounts = useMemo(() => {
    const q = search.trim().toLowerCase()
    const filtered = accounts.filter((acc) => {
      const un = Math.max(0, acc.coinBalance || 0)
      const wd = Math.max(0, acc.withdrawnCoins || 0)

      if (filterMode === 'unwithdrawn' && un <= 0) return false
      if (filterMode === 'withdrawn' && wd <= 0) return false

      const devName = acc.deviceName?.trim() || 'Unassigned Phone'
      if (selectedDevice !== 'all' && devName !== selectedDevice) return false

      if (q) {
        const hit =
          acc.name.toLowerCase().includes(q) ||
          (acc.gmail ?? '').toLowerCase().includes(q) ||
          (acc.username ?? '').toLowerCase().includes(q) ||
          (acc.phoneLast4 ?? '').includes(q) ||
          (acc.notes ?? '').toLowerCase().includes(q) ||
          devName.toLowerCase().includes(q)
        if (!hit) return false
      }
      return true
    })

    if (sortBy === 'default') return filtered
    const mult = sortDir === 'asc' ? 1 : -1
    return [...filtered].sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name, 'en') * mult
      if (sortBy === 'unwithdrawn') return ((a.coinBalance || 0) - (b.coinBalance || 0)) * mult
      if (sortBy === 'withdrawn') return ((a.withdrawnCoins || 0) - (b.withdrawnCoins || 0)) * mult
      const totalA = (a.coinBalance || 0) + (a.withdrawnCoins || 0)
      const totalB = (b.coinBalance || 0) + (b.withdrawnCoins || 0)
      return (totalA - totalB) * mult
    })
  }, [accounts, filterMode, selectedDevice, search, sortBy, sortDir])

  const handleSort = (field: Exclude<CoinSortField, 'default'>) => {
    if (sortBy === field) {
      if (sortDir === 'desc') setSortDir('asc')
      else setSortBy('default')
    } else {
      setSortBy(field)
      setSortDir(field === 'name' ? 'asc' : 'desc')
    }
  }

  const startInlineEdit = (acc: ShopeeAccount, field: 'unwithdrawn' | 'withdrawn') => {
    setEditingCell({ id: acc.id, field })
    setEditingVal(String(field === 'unwithdrawn' ? acc.coinBalance : acc.withdrawnCoins ?? 0))
  }

  const commitInlineEdit = async (acc: ShopeeAccount, field: 'unwithdrawn' | 'withdrawn') => {
    const parsed = Number.parseInt(editingVal.replace(/[^\d]/g, ''), 10)
    setEditingCell(null)
    if (Number.isNaN(parsed)) return
    if (field === 'unwithdrawn' && parsed !== acc.coinBalance) {
      await setAccountBalance(acc.id, parsed, 'Edited unwithdrawn coins')
    } else if (field === 'withdrawn' && parsed !== (acc.withdrawnCoins ?? 0)) {
      await setAccountWithdrawnCoins(acc.id, parsed, 'Edited withdrawn coins')
    }
  }

  const commitExpiryEdit = async (acc: ShopeeAccount) => {
    const nextVal = editingExpiryVal.trim() || null
    setEditingExpiryId(null)
    if (nextVal !== (acc.withdrawnExpiringDate ?? null)) {
      await setAccountWithdrawnExpiry(acc.id, nextVal)
    }
  }

  if (accounts.length === 0) {
    return (
      <div className="card-surface rounded-2xl p-8 sm:p-12 text-center max-w-xl mx-auto mt-6">
        <div className="w-14 h-14 rounded-2xl bg-[#FFF1EE] text-[#EE4D2D] dark:bg-[#EE4D2D]/15 mx-auto flex items-center justify-center mb-4">
          <Coins className="w-7 h-7" />
        </div>
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          No Shopee accounts yet
        </h2>
        <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
          Add your first account or import from Excel / CSV to track unwithdrawn and withdrawn coins.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onOpenBulkImport}
            className="px-4 h-10 rounded-xl border border-green-500 bg-transparent text-sm font-semibold text-green-600 hover:bg-green-50/70 hover:border-green-600 dark:border-green-400 dark:text-green-400 dark:hover:bg-green-950/30 inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-green-500 dark:text-green-400" />
            Paste Excel / CSV
          </button>
          <button
            type="button"
            onClick={() => setQuickAddAccountOpen(true)}
            className="btn-primary-coral px-5 h-10 rounded-xl text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Account
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3 w-full min-w-0 lg:h-full lg:min-h-0">
      {/* Desktop Compact 1-Row KPI Strip */}
      <div className="hidden md:grid shrink-0 grid-cols-2 xl:grid-cols-4 gap-3">
        {/* Card 1: Unwithdrawn Coins */}
        <div className="kpi-card-gradient rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-0.5">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Unwithdrawn Coins
            </span>
            <span className="block text-lg font-extrabold text-amber-600 dark:text-amber-400 tabular-nums-inter">
              {formatNumber(kpi.totalUnwithdrawn)}{' '}
              <span className="text-xs font-semibold text-slate-400">coins</span>
            </span>
            <span className="block text-[11px] font-semibold text-[#EE4D2D] tabular-nums-inter">
              {kpi.unwithdrawnCount} accounts
            </span>
          </div>
          <span className="w-11 h-11 rounded-xl border bg-amber-100/80 border-amber-300/60 text-amber-600 dark:bg-amber-950/60 dark:border-amber-700/60 dark:text-amber-400 flex items-center justify-center shrink-0">
            <Coins className="w-6 h-6" strokeWidth={2.2} />
          </span>
        </div>

        {/* Card 2: Withdrawn Coins */}
        <div className="kpi-card-gradient rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-0.5">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Withdrawn Coins
            </span>
            <span className="block text-lg font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums-inter">
              {formatNumber(kpi.totalWithdrawn)}{' '}
              <span className="text-xs font-semibold text-slate-400">coins</span>
            </span>
            <span className="block text-[11px] text-slate-400 tabular-nums-inter">
              ≈ {formatVnd(kpi.totalWithdrawn)}
            </span>
          </div>
          <span className="w-11 h-11 rounded-xl border bg-emerald-100/80 border-emerald-300/60 text-emerald-600 dark:bg-emerald-950/60 dark:border-emerald-700/60 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Wallet className="w-6 h-6" strokeWidth={2.2} />
          </span>
        </div>

        {/* Card 3: Total Coins */}
        <div className="kpi-card-gradient rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-0.5">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Total Coins
            </span>
            <span className="block text-lg font-extrabold text-slate-900 dark:text-white tabular-nums-inter">
              {formatNumber(kpi.totalCombined)}{' '}
              <span className="text-xs font-semibold text-slate-400">coins</span>
            </span>
            <span className="block text-[11px] text-slate-400 tabular-nums-inter">
              ≈ {formatVnd(kpi.totalCombined)} · {kpi.totalAccounts} accs
            </span>
          </div>
          <span className="w-11 h-11 rounded-xl border bg-[#FFF0EC] border-[#EE4D2D]/20 text-[#EE4D2D] dark:bg-[#EE4D2D]/15 dark:border-[#EE4D2D]/30 flex items-center justify-center shrink-0">
            <Layers className="w-6 h-6" strokeWidth={2.2} />
          </span>
        </div>

        {/* Card 4: Withdrawn Expiring (<7d) */}
        <div className="kpi-card-gradient rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-0.5">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Withdrawn Exp (&lt;7d)
            </span>
            <span className="block text-lg font-extrabold text-rose-600 dark:text-rose-400 tabular-nums-inter">
              {formatNumber(kpi.expiringCoinsTotal)}{' '}
              <span className="text-xs font-semibold text-slate-400">coins</span>
            </span>
            <span className="block text-[11px] text-slate-400 tabular-nums-inter">
              {kpi.expiringAccountsCount} accounts
            </span>
          </div>
          <span className="w-11 h-11 rounded-xl border bg-rose-100/80 border-rose-300/60 text-rose-600 dark:bg-rose-950/60 dark:border-rose-700/60 dark:text-rose-400 flex items-center justify-center shrink-0">
            <Clock className="w-6 h-6" strokeWidth={2.2} />
          </span>
        </div>
      </div>

      {/* Mobile Compact Summary Banner */}
      <div className="md:hidden kpi-card-gradient rounded-2xl p-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold uppercase text-slate-400">Unwithdrawn</p>
            <p className="text-lg font-extrabold text-amber-600 dark:text-amber-400 tabular-nums-inter">
              {formatNumber(kpi.totalUnwithdrawn)} coins
            </p>
          </div>
          <div className="text-right">
            <p className="text-[11px] font-semibold uppercase text-slate-400">Withdrawn</p>
            <p className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums-inter">
              {formatNumber(kpi.totalWithdrawn)} coins
            </p>
          </div>
        </div>
      </div>

      {/* Single-Row Filter & Control Toolbar */}
      <div className="sticky top-12 lg:static z-20 shrink-0 card-surface rounded-xl px-3 py-2 flex flex-wrap lg:flex-nowrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 flex-wrap w-full lg:w-auto">
          <div className="relative w-full sm:w-72 lg:w-80 shrink-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search account name, Gmail..."
              className="w-full h-8 pl-9 pr-16 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 text-xs sm:text-sm focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:border-[#EE4D2D]"
            />
            <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[10px] font-semibold text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none">
              CTRL+K
            </kbd>
          </div>

          <PhoneSelect
            value={selectedDevice}
            onChange={setSelectedDevice}
            options={deviceCounts.map(([name, stats]) => ({ name, count: stats.total }))}
          />
        </div>

        <div className="flex items-center gap-2.5 flex-wrap shrink-0">

          <div className="flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800/80 gap-0.5">
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer tabular-nums-inter ${
                filterMode === 'all'
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              All ({kpi.totalAccounts})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('unwithdrawn')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors inline-flex items-center gap-1.5 cursor-pointer tabular-nums-inter ${
                filterMode === 'unwithdrawn'
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              <span>Unwithdrawn</span>
              <span className="px-1.5 py-0.2 rounded-full bg-amber-500 text-white text-[10px] leading-tight">
                {kpi.unwithdrawnCount}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('withdrawn')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer tabular-nums-inter ${
                filterMode === 'withdrawn'
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              Withdrawn ({kpi.withdrawnCount})
            </button>
          </div>
        </div>
      </div>

      {/* Empty Filtered State */}
      {filteredAccounts.length === 0 ? (
        <div className="card-surface rounded-2xl p-8 text-center">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            No accounts match the current filter.
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Fixed-Header Scroll-Body Coin Table */}
          <div className="hidden md:flex flex-col flex-1 min-h-0 card-surface rounded-2xl overflow-hidden">
            <div className="flex-1 min-h-0 overflow-auto">
              <table className="w-full table-fixed text-left border-collapse">
                <thead className="sticky top-0 z-10 bg-slate-50 dark:bg-slate-800 border-b border-slate-200/80 dark:border-slate-700/80 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-2.5 w-[30%]">
                      <button
                        type="button"
                        onClick={() => handleSort('name')}
                        className={`inline-flex items-center gap-1 hover:text-slate-800 dark:hover:text-white cursor-pointer ${
                          sortBy === 'name' ? 'text-[#EE4D2D]' : ''
                        }`}
                      >
                        Account
                        <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="px-3 py-2.5 text-right w-[18%]">
                      <button
                        type="button"
                        onClick={() => handleSort('unwithdrawn')}
                        className={`inline-flex items-center justify-end gap-1 ml-auto hover:text-slate-800 dark:hover:text-white cursor-pointer ${
                          sortBy === 'unwithdrawn' ? 'text-[#EE4D2D]' : ''
                        }`}
                      >
                        Unwithdrawn
                        <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="px-3 py-2.5 text-right w-[20%]">
                      <button
                        type="button"
                        onClick={() => handleSort('withdrawn')}
                        className={`inline-flex items-center justify-end gap-1 ml-auto hover:text-slate-800 dark:hover:text-white cursor-pointer ${
                          sortBy === 'withdrawn' ? 'text-[#EE4D2D]' : ''
                        }`}
                      >
                        Withdrawn
                        <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="px-3 py-2.5 w-[16%]">Monthly Limit</th>
                    <th className="px-4 py-2.5 text-right w-[16%]">
                      <button
                        type="button"
                        onClick={() => handleSort('total')}
                        className={`inline-flex items-center justify-end gap-1 ml-auto hover:text-slate-800 dark:hover:text-white cursor-pointer ${
                          sortBy === 'total' ? 'text-[#EE4D2D]' : ''
                        }`}
                      >
                        Total Coins
                        <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
                  {filteredAccounts.map((acc) => {
                    const mono = getAccountMonogram(acc.name)
                    const limitReached = isMonthlyCoinLimitReached(acc)
                    const unwithdrawn = Math.max(0, acc.coinBalance || 0)
                    const withdrawn = Math.max(0, acc.withdrawnCoins || 0)
                    const total = unwithdrawn + withdrawn
                    const isEditingUn =
                      editingCell?.id === acc.id && editingCell.field === 'unwithdrawn'
                    const isEditingWd =
                      editingCell?.id === acc.id && editingCell.field === 'withdrawn'

                    return (
                      <tr
                        key={acc.id}
                        className="transition-colors hover:bg-[#FAFAF9] dark:hover:bg-slate-800/40"
                      >
                        {/* Account Cell */}
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <button
                              type="button"
                              onClick={() => setSelectedDrawerAccountId(acc.id)}
                              className={`w-8 h-8 rounded-full ${mono.colorClass} text-[11px] font-extrabold flex items-center justify-center shrink-0 cursor-pointer tabular-nums-inter`}
                              title="View account details"
                            >
                              {mono.text}
                            </button>
                            <button
                              type="button"
                              onClick={() => setSelectedDrawerAccountId(acc.id)}
                              className="text-left min-w-0 flex-1 group cursor-pointer"
                            >
                              <p className="font-bold text-sm text-slate-900 dark:text-white group-hover:text-[#EE4D2D] truncate">
                                {maskAccountName(acc.name, privacyMode)}
                              </p>
                              <p className="text-[11px] text-slate-400 tabular-nums-inter truncate">
                                {acc.gmail
                                  ? maskEmail(acc.gmail, privacyMode)
                                  : acc.phoneLast4
                                    ? `•••• ${privacyMode ? '••••' : acc.phoneLast4}`
                                    : acc.username || 'No Gmail'}
                                {acc.deviceName ? ` · ${acc.deviceName}` : ''}
                              </p>
                            </button>
                          </div>
                        </td>

                        {/* Unwithdrawn Cell (Inline Editable) */}
                        <td className="px-3 py-2.5 text-right">
                          {isEditingUn ? (
                            <input
                              type="number"
                              min={0}
                              autoFocus
                              aria-label={`Unwithdrawn coins input for ${acc.name}`}
                              value={editingVal}
                              onChange={(e) => setEditingVal(e.target.value)}
                              onBlur={() => void commitInlineEdit(acc, 'unwithdrawn')}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') void commitInlineEdit(acc, 'unwithdrawn')
                                if (e.key === 'Escape') setEditingCell(null)
                              }}
                              className="w-28 h-8 px-2.5 rounded-lg border border-[#EE4D2D] bg-white dark:bg-slate-900 text-xs font-bold text-right text-amber-600 dark:text-amber-300 tabular-nums-inter focus:outline-none ml-auto block"
                            />
                          ) : (
                            <button
                              type="button"
                              aria-label={`Edit unwithdrawn coins for ${acc.name}`}
                              onClick={() => startInlineEdit(acc, 'unwithdrawn')}
                              title="Click to edit unwithdrawn coins"
                              className="group/un inline-flex items-center justify-end gap-1.5 px-2.5 py-1 rounded-lg hover:bg-amber-50 dark:hover:bg-amber-950/40 text-xs font-bold text-amber-600 dark:text-amber-400 tabular-nums-inter cursor-pointer"
                            >
                              <Pencil className="w-3 h-3 text-slate-400 opacity-0 group-hover/un:opacity-100 transition-opacity" />
                              <Coins className="w-3.5 h-3.5 shrink-0" />
                              <span>{formatNumber(unwithdrawn)}</span>
                            </button>
                          )}
                        </td>

                        {/* Withdrawn Cell (Inline Editable + Expiry Date for Withdrawn Coins Only) */}
                        <td className="px-3 py-2.5 text-right">
                          <div className="flex flex-col items-end gap-0.5">
                            {isEditingWd ? (
                              <input
                                type="number"
                                min={0}
                                autoFocus
                                aria-label={`Withdrawn coins input for ${acc.name}`}
                                value={editingVal}
                                onChange={(e) => setEditingVal(e.target.value)}
                                onBlur={() => void commitInlineEdit(acc, 'withdrawn')}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') void commitInlineEdit(acc, 'withdrawn')
                                  if (e.key === 'Escape') setEditingCell(null)
                                }}
                                className="w-28 h-8 px-2.5 rounded-lg border border-emerald-500 bg-white dark:bg-slate-900 text-xs font-bold text-right text-emerald-700 dark:text-emerald-300 tabular-nums-inter focus:outline-none ml-auto block"
                              />
                            ) : (
                              <button
                                type="button"
                                aria-label={`Edit withdrawn coins for ${acc.name}`}
                                onClick={() => startInlineEdit(acc, 'withdrawn')}
                                title="Click to edit withdrawn coins"
                                className="group/wd inline-flex items-center justify-end gap-1.5 px-2.5 py-0.5 rounded-lg hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-xs font-bold text-emerald-600 dark:text-emerald-400 tabular-nums-inter cursor-pointer"
                              >
                                <Pencil className="w-3 h-3 text-slate-400 opacity-0 group-hover/wd:opacity-100 transition-opacity" />
                                <Wallet className="w-3.5 h-3.5 shrink-0" />
                                <span>{formatNumber(withdrawn)}</span>
                              </button>
                            )}

                            {withdrawn > 0 &&
                              (editingExpiryId === acc.id ? (
                                <input
                                  type="date"
                                  autoFocus
                                  aria-label={`Withdrawn expiry date input for ${acc.name}`}
                                  value={editingExpiryVal}
                                  onChange={(e) => setEditingExpiryVal(e.target.value)}
                                  onBlur={() => void commitExpiryEdit(acc)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') void commitExpiryEdit(acc)
                                    if (e.key === 'Escape') setEditingExpiryId(null)
                                  }}
                                  className="h-6 px-1.5 rounded-md border border-[#EE4D2D] bg-white dark:bg-slate-900 text-[11px] tabular-nums-inter focus:outline-none"
                                />
                              ) : (
                                <button
                                  type="button"
                                  aria-label={`Edit withdrawn expiry date for ${acc.name}`}
                                  onClick={() => {
                                    setEditingExpiryId(acc.id)
                                    setEditingExpiryVal(acc.withdrawnExpiringDate?.slice(0, 10) ?? '')
                                  }}
                                  title="Click to update withdrawn coins expiry date"
                                  className={`px-2 py-0.5 rounded text-[10px] tabular-nums-inter cursor-pointer transition-colors ${
                                    isCoinsExpiringSoon(acc)
                                      ? 'text-rose-600 dark:text-rose-400 font-bold hover:bg-rose-50 dark:hover:bg-rose-950/40'
                                      : acc.withdrawnExpiringDate
                                        ? 'text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                                        : 'text-slate-400/80 hover:text-[#EE4D2D] hover:bg-slate-100 dark:hover:bg-slate-800'
                                  }`}
                                >
                                  {acc.withdrawnExpiringDate
                                    ? `Exp ${formatShortDate(acc.withdrawnExpiringDate)}`
                                    : '+ Set expiry'}
                                </button>
                              ))}
                          </div>
                        </td>

                        {/* Monthly Limit Cell */}
                        <td className="px-3 py-2.5">
                          <button
                            type="button"
                            aria-label={`Toggle monthly coin limit in Coin Tracker for ${acc.name}`}
                            title={
                              limitReached
                                ? `Reached for ${acc.monthlyCoinLimitMonth ?? getVietnamMonthKey()} — auto-resets next month`
                                : 'Mark if this account hit its monthly coin-earning limit'
                            }
                            onClick={() =>
                              void setAccountMonthlyLimitReached(acc.id, !limitReached)
                            }
                            className={`inline-flex flex-col items-start px-2.5 py-1 rounded-lg border bg-transparent text-xs font-semibold cursor-pointer transition-colors ${
                              limitReached
                                ? 'border-rose-500 text-rose-600 hover:bg-rose-50/70 dark:border-rose-400 dark:text-rose-400 dark:hover:bg-rose-950/30'
                                : 'border-slate-300 text-slate-600 hover:border-[#EE4D2D]/70 hover:text-[#EE4D2D] dark:border-slate-700 dark:text-slate-300'
                            }`}
                          >
                            <span className="inline-flex items-center gap-1 whitespace-nowrap">
                              <Gauge className="w-3 h-3" />
                              {limitReached ? 'Limit Reached' : 'Not Reached'}
                            </span>
                            <span className="text-[10px] opacity-75 tabular-nums-inter whitespace-nowrap">
                              {limitReached ? 'Resets next mo' : getVietnamMonthKey()}
                            </span>
                          </button>
                        </td>

                        {/* Total Cell */}
                        <td className="px-4 py-2.5 text-right tabular-nums-inter">
                          <span className="block text-base font-extrabold text-slate-900 dark:text-white tabular-nums-inter tracking-tight leading-tight">
                            {formatNumber(total)}
                          </span>
                          <span className="block text-[10px] font-medium text-slate-400">
                            coins
                          </span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            <div className="shrink-0 px-4 py-2 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-[#131A2A] flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums-inter">
              <span>
                Showing <strong className="text-slate-800 dark:text-white">{filteredAccounts.length}</strong> accounts ·{' '}
                Unwithdrawn <strong className="text-amber-600 dark:text-amber-400">{formatNumber(kpi.totalUnwithdrawn)}</strong> ·{' '}
                Withdrawn <strong className="text-emerald-600 dark:text-emerald-400">{formatNumber(kpi.totalWithdrawn)}</strong>
              </span>
              <span>Click any amount to edit inline</span>
            </div>
          </div>

          {/* Mobile Stacked Cards */}
          <div className="md:hidden space-y-2.5">
            {filteredAccounts.map((acc) => {
              const unwithdrawn = Math.max(0, acc.coinBalance || 0)
              const withdrawn = Math.max(0, acc.withdrawnCoins || 0)
              return (
                <div key={acc.id} className="card-surface rounded-2xl p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedDrawerAccountId(acc.id)}
                      className="text-left min-w-0 cursor-pointer"
                    >
                      <p className="font-bold text-sm text-slate-900 dark:text-white truncate">
                        {maskAccountName(acc.name, privacyMode)}
                      </p>
                      <p className="text-[11px] text-slate-400 tabular-nums-inter truncate">
                        {acc.gmail
                          ? maskEmail(acc.gmail, privacyMode)
                          : acc.phoneLast4
                            ? maskPhone(acc.phoneLast4, privacyMode)
                            : 'No Gmail'}
                        {acc.deviceName ? ` · ${acc.deviceName}` : ''}
                      </p>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs tabular-nums-inter">
                    <button
                      type="button"
                      onClick={() => setSelectedDrawerAccountId(acc.id)}
                      className="rounded-xl bg-amber-50/70 dark:bg-amber-950/30 p-2 text-left cursor-pointer"
                    >
                      <span className="block text-[10px] text-slate-500">Unwithdrawn</span>
                      <span className="font-bold text-amber-600 dark:text-amber-400">
                        {formatNumber(unwithdrawn)}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedDrawerAccountId(acc.id)}
                      className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 p-2 text-left cursor-pointer"
                    >
                      <span className="block text-[10px] text-slate-500">Withdrawn</span>
                      <span className="font-bold text-emerald-600 dark:text-emerald-400">
                        {formatNumber(withdrawn)}
                      </span>
                      {withdrawn > 0 && acc.withdrawnExpiringDate && (
                        <span
                          className={`block text-[10px] mt-0.5 ${
                            isCoinsExpiringSoon(acc)
                              ? 'text-rose-600 dark:text-rose-400 font-semibold'
                              : 'text-slate-400'
                          }`}
                        >
                          Exp {formatShortDate(acc.withdrawnExpiringDate)}
                        </span>
                      )}
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
